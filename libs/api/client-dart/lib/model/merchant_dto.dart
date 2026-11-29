//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class MerchantDto {
  /// Returns a new [MerchantDto] instance.
  MerchantDto({
    required this.active,
    required this.colors,
    required this.createdAt,
    required this.id,
    required this.logoUrl,
    required this.name,
    required this.rewardName,
    required this.stampsRequired,
    required this.template,
    required this.updatedAt,
  });

  bool active;

  MerchantColorsDto colors;

  DateTime createdAt;

  /// Slug, immutable
  String id;

  /// Path relative to the API origin, or null without a logo
  String? logoUrl;

  String name;

  String rewardName;

  num stampsRequired;

  CardTemplate template;

  DateTime updatedAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MerchantDto &&
          other.active == active &&
          other.colors == colors &&
          other.createdAt == createdAt &&
          other.id == id &&
          other.logoUrl == logoUrl &&
          other.name == name &&
          other.rewardName == rewardName &&
          other.stampsRequired == stampsRequired &&
          other.template == template &&
          other.updatedAt == updatedAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (active.hashCode) +
      (colors.hashCode) +
      (createdAt.hashCode) +
      (id.hashCode) +
      (logoUrl == null ? 0 : logoUrl!.hashCode) +
      (name.hashCode) +
      (rewardName.hashCode) +
      (stampsRequired.hashCode) +
      (template.hashCode) +
      (updatedAt.hashCode);

  @override
  String toString() =>
      'MerchantDto[active=$active, colors=$colors, createdAt=$createdAt, id=$id, logoUrl=$logoUrl, name=$name, rewardName=$rewardName, stampsRequired=$stampsRequired, template=$template, updatedAt=$updatedAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'active'] = this.active;
    json[r'colors'] = this.colors;
    json[r'createdAt'] = this.createdAt.toUtc().toIso8601String();
    json[r'id'] = this.id;
    if (this.logoUrl != null) {
      json[r'logoUrl'] = this.logoUrl;
    } else {
      json[r'logoUrl'] = null;
    }
    json[r'name'] = this.name;
    json[r'rewardName'] = this.rewardName;
    json[r'stampsRequired'] = this.stampsRequired;
    json[r'template'] = this.template;
    json[r'updatedAt'] = this.updatedAt.toUtc().toIso8601String();
    return json;
  }

  /// Returns a new [MerchantDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MerchantDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'active'),
            'Required key "MerchantDto[active]" is missing from JSON.');
        assert(json[r'active'] != null,
            'Required key "MerchantDto[active]" has a null value in JSON.');
        assert(json.containsKey(r'colors'),
            'Required key "MerchantDto[colors]" is missing from JSON.');
        assert(json[r'colors'] != null,
            'Required key "MerchantDto[colors]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'),
            'Required key "MerchantDto[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null,
            'Required key "MerchantDto[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'id'),
            'Required key "MerchantDto[id]" is missing from JSON.');
        assert(json[r'id'] != null,
            'Required key "MerchantDto[id]" has a null value in JSON.');
        assert(json.containsKey(r'logoUrl'),
            'Required key "MerchantDto[logoUrl]" is missing from JSON.');
        assert(json.containsKey(r'name'),
            'Required key "MerchantDto[name]" is missing from JSON.');
        assert(json[r'name'] != null,
            'Required key "MerchantDto[name]" has a null value in JSON.');
        assert(json.containsKey(r'rewardName'),
            'Required key "MerchantDto[rewardName]" is missing from JSON.');
        assert(json[r'rewardName'] != null,
            'Required key "MerchantDto[rewardName]" has a null value in JSON.');
        assert(json.containsKey(r'stampsRequired'),
            'Required key "MerchantDto[stampsRequired]" is missing from JSON.');
        assert(json[r'stampsRequired'] != null,
            'Required key "MerchantDto[stampsRequired]" has a null value in JSON.');
        assert(json.containsKey(r'template'),
            'Required key "MerchantDto[template]" is missing from JSON.');
        assert(json[r'template'] != null,
            'Required key "MerchantDto[template]" has a null value in JSON.');
        assert(json.containsKey(r'updatedAt'),
            'Required key "MerchantDto[updatedAt]" is missing from JSON.');
        assert(json[r'updatedAt'] != null,
            'Required key "MerchantDto[updatedAt]" has a null value in JSON.');
        return true;
      }());

      return MerchantDto(
        active: mapValueOfType<bool>(json, r'active')!,
        colors: MerchantColorsDto.fromJson(json[r'colors'])!,
        createdAt: mapDateTime(json, r'createdAt', r'')!,
        id: mapValueOfType<String>(json, r'id')!,
        logoUrl: mapValueOfType<String>(json, r'logoUrl'),
        name: mapValueOfType<String>(json, r'name')!,
        rewardName: mapValueOfType<String>(json, r'rewardName')!,
        stampsRequired: num.parse('${json[r'stampsRequired']}'),
        template: CardTemplate.fromJson(json[r'template'])!,
        updatedAt: mapDateTime(json, r'updatedAt', r'')!,
      );
    }
    return null;
  }

  static List<MerchantDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MerchantDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MerchantDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MerchantDto> mapFromJson(dynamic json) {
    final map = <String, MerchantDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MerchantDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MerchantDto-objects as value to a dart map
  static Map<String, List<MerchantDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MerchantDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MerchantDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'active',
    'colors',
    'createdAt',
    'id',
    'logoUrl',
    'name',
    'rewardName',
    'stampsRequired',
    'template',
    'updatedAt',
  };
}
